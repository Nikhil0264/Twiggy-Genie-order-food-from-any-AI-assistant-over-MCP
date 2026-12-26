
import { Router } from "express";
import { authenticate, type AuthRequest } from "../middleware/auth.js";
import { calculateEstimatedDeliveryMinutes } from "../services/deliveryEta.js";
import prisma from "../config/prisma.js";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res) => {
  try {
    const city =
      typeof req.query.city === "string"
        ? req.query.city.trim()
        : undefined;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    const user=req.user!;
    const q=(key:string)=>typeof req.query[key]==="string" ? (req.query[key] as string).trim() : undefined;
    const numeric=(key:string)=>{const v=q(key); if(v===undefined)return undefined; const n=Number(v); if(!Number.isFinite(n)||n<0)throw new Error("INVALID_FILTER"); return n;};
    const maxPrice=numeric("max_price"), minRating=numeric("min_rating"), maxEta=numeric("max_eta_minutes"), spice=numeric("spice_level");
    const cuisine=q("cuisine"), veg=q("veg_only")==="true";
    const restaurantsRaw=await prisma.restaurant.findMany({where:{isOpen:true,isActive:true,city:{equals:city || user.city,mode:"insensitive"},...(search?{name:{contains:search,mode:"insensitive"}}:{}),...(minRating!==undefined?{rating:{gte:minRating}}:{})},include:{dishes:{where:{isActive:true}}},orderBy:{rating:"desc"}});
    const restaurants=restaurantsRaw.map(r=>{
      if(cuisine && !r.cuisine.some(c=>c.toLowerCase()===cuisine.toLowerCase()))return null;
      const dishes=r.dishes.filter(d=>{
        const type=d.foodType;
        if((veg||user.diet==="VEG") && type!=="VEG")return false;
        if(user.diet==="JAIN" && !d.isJain)return false;
        if(user.diet==="EGGETARIAN" && type==="NONVEG")return false;
        if(d.allergens.some(a=>user.allergens.some(u=>u.trim().toLowerCase()===a.trim().toLowerCase())))return false;
        if(maxPrice!==undefined && Number(d.price)>maxPrice)return false;
        if(spice!==undefined && d.spiceLevel!==spice)return false;
        const eta=calculateEstimatedDeliveryMinutes({restaurantLatitude:r.latitude,restaurantLongitude:r.longitude,userLatitude:user.latitude,userLongitude:user.longitude,preparationTimes:[d.prepTime]});
        return maxEta===undefined || (eta!==null && eta<=maxEta);
      }).map(d=>({id:d.id,name:d.name,price:d.price,foodType:d.foodType,spiceLevel:d.spiceLevel,prepTime:d.prepTime,allergens:d.allergens}));
      return dishes.length?{id:r.id,name:r.name,city:r.city,cuisine:r.cuisine,rating:r.rating,dishes}:null;
    }).filter(r=>r!==null);
    res.status(200).json({
      success: true,
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    if(error instanceof Error && error.message==="INVALID_FILTER")return res.status(400).json({message:"Invalid filter"});
    console.error("Restaurant search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch restaurants",
    });
  }
});

export default router;
